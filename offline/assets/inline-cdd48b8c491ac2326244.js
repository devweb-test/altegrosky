
function _processform_8BACKi(){
	if (BX('bxajaxid_370cd243e151e3ae40c784ea0cf653bd_8BACKi'))
	{
		var obForm = BX('bxajaxid_370cd243e151e3ae40c784ea0cf653bd_8BACKi').form;
		BX.bind(obForm, 'submit', function() {BX.ajax.submitComponentForm(this, 'comp_370cd243e151e3ae40c784ea0cf653bd', true)});
	}
	BX.removeCustomEvent('onAjaxSuccess', _processform_8BACKi);
}
if (BX('bxajaxid_370cd243e151e3ae40c784ea0cf653bd_8BACKi'))
	_processform_8BACKi();
else
	BX.addCustomEvent('onAjaxSuccess', _processform_8BACKi);
