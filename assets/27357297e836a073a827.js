var HistoryAPI = {
    state: {},
    init: function(){
        window.location.search.replace(
            new RegExp( "([^?=&]+)(=([^&]*))?", "g" ),
            function( $0, $1, $2, $3 ){
                this.state[$1] = $3;
            }.bind(this)
        );
    },
    set: function(key, value){
        if(value == ""){
            delete this.state[key];
        }else{
            this.state[key] = value;
        }
        this.apply();
    },
    get: function(key){
        if(this.state[key] === undefined){
            return false;
        }
        return this.state[key];
    },
    new: function(state){
        this.state = state;
        this.apply();
    },
    apply: function(){
        var url = '?',
            count = 0,
            first = true;

        for (var key in this.state) {
            count++;
            url += (first) ? '' : '&';
            first = false;
            url += key + '=' + this.state[key];
        }
        url = (count == 0) ? window.location.pathname : url;

        history.pushState({}, '', url);
    },
    remove: function(key){
        delete this.state[key];
        this.apply();
    },
    clear: function(){
        this.state = {};
        this.apply();
    }
}

HistoryAPI.init();
