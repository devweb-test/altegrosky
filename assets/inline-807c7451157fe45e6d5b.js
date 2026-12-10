
function _processform_8BACKi(){
	if (BX('bxajaxid_8b4cdfcd6f70102a30c438f49e4ffa6d_8BACKi'))
	{
		var obForm = BX('bxajaxid_8b4cdfcd6f70102a30c438f49e4ffa6d_8BACKi').form;
		BX.bind(obForm, 'submit', function() {BX.ajax.submitComponentForm(this, 'comp_8b4cdfcd6f70102a30c438f49e4ffa6d', true)});
	}
	BX.removeCustomEvent('onAjaxSuccess', _processform_8BACKi);
}
if (BX('bxajaxid_8b4cdfcd6f70102a30c438f49e4ffa6d_8BACKi'))
	_processform_8BACKi();
else
	BX.addCustomEvent('onAjaxSuccess', _processform_8BACKi);
